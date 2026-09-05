package com.mintplus.view.AccountSetting.adapter;

import android.graphics.Color;
import android.text.TextUtils;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.RelativeLayout;

import androidx.annotation.NonNull;
import androidx.appcompat.widget.AppCompatImageView;
import androidx.appcompat.widget.AppCompatTextView;
import androidx.recyclerview.widget.RecyclerView;

import com.mintplus.R;
import com.mintplus.data.network.response.OrdersResponse;
import com.mintplus.di.listeners.onTopsellingClick;
import com.mintplus.di.utility.Utils;

import java.text.ParseException;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;

public class OrderListAdapter extends RecyclerView.Adapter<OrderListAdapter.MyViewHolder> {

    private ArrayList<OrdersResponse.OrderList> mOrdersList;
    private onTopsellingClick monTopsellingClick;

    public OrderListAdapter(ArrayList<OrdersResponse.OrderList> aOrdersList, onTopsellingClick aonTopsellingClick) {
        this.mOrdersList = aOrdersList;
        this.monTopsellingClick = aonTopsellingClick;
    }


    @NonNull
    @Override
    public OrderListAdapter.MyViewHolder onCreateViewHolder(@NonNull ViewGroup parent, int viewType) {
        View itemView = LayoutInflater.from(parent.getContext()).inflate(R.layout.orderlist_item, parent, false);
        return new OrderListAdapter.MyViewHolder(itemView);
    }

    @Override
    public void onBindViewHolder(@NonNull OrderListAdapter.MyViewHolder holder, int position) {

        if (!Utils.isEmpty(mOrdersList.get(position).OrderID)) {
            holder.mOrderId.setText("ORDER #" + mOrdersList.get(position).OrderID);
        }

        if (!Utils.isEmpty(mOrdersList.get(position).AddressType)) {
            holder.mAddressTypename.setText(mOrdersList.get(position).AddressType);
        }
        if (mOrdersList.get(position).AddressType.equalsIgnoreCase("Home"))
            holder.mAddressIcon.setImageResource(R.drawable.ic_home);
        else if (mOrdersList.get(position).AddressType.equalsIgnoreCase("Office"))
            holder.mAddressIcon.setImageResource(R.drawable.ic_officeaddress);
        else
            holder.mAddressIcon.setImageResource(R.drawable.ic_locationaddress);

       /* if (!Utils.isEmpty(mOrdersList.get(position).OrderCost)) {

            double aOrderCost = SumOfOrderAmt(mOrdersList.get(position));
            holder.mOrderAmount.setText("\u20b9" + String.format("%.02f", aOrderCost));
           *//* if (!Utils.isEmpty(mOrdersList.get(position).Rewards)) {
                double aRewardsVal = Double.parseDouble(mOrdersList.get(position).Rewards);
                double aOrderVal = SumOfOrderAmt(mOrdersList.get(position));
//                double aOrderVal= Double.parseDouble(mOrdersList.get(position).OrderCost);
//                aOrderVal=aOrderVal-aRewardsVal;
                holder.mOrderAmount.setText("\u20b9" + String.format("%.02f", aOrderVal));
            } else
                holder.mOrderAmount.setText("\u20b9" + String.format("%.02f", aOrderCost));*//*

         *//*if (!Utils.isEmpty(mOrdersList.get(position).OfferCode)) {
                double aOfferAmtVal = Double.parseDouble(mOrdersList.get(position).OfferAmount);
                double aOrderVal = SumOfOrderAmt(mOrdersList.get(position));
                aOrderVal=aOrderVal-aOfferAmtVal;
                holder.mOrderAmount.setText("\u20b9" + String.format("%.02f", aOrderVal));
            }*//*

        }*/

        holder.mOrderAmount.setText("\u20b9" + mOrdersList.get(position).OrderCost);


        if (!Utils.isEmpty(mOrdersList.get(position).OrderStatus)) {
            if (mOrdersList.get(position).OrderStatus.equalsIgnoreCase("ORDPL")) {
                holder.mOrderStatus.setText("Order Placed");
                holder.mOrderStatusIcon.setImageResource(R.drawable.orderplaced);
                holder.mCancelOrder.setVisibility(View.VISIBLE);
            } else if (mOrdersList.get(position).OrderStatus.equalsIgnoreCase("ORDTRA")) {
                holder.mOrderStatus.setText("Order InTransit");
                holder.mOrderStatusIcon.setImageResource(R.drawable.intransit);
            } else if (mOrdersList.get(position).OrderStatus.equalsIgnoreCase("ORDDE")) {
                holder.mOrderStatus.setText("Out for Delivery");
                holder.mOrderStatusIcon.setImageResource(R.drawable.delivery);
            } else if (mOrdersList.get(position).OrderStatus.equalsIgnoreCase("ORDCL")) {
                holder.mOrderStatus.setText("Delivered");
                holder.mOrderStatusIcon.setImageResource(R.drawable.delivered);
                holder.mOrderStatus.setTextColor(Color.parseColor("#6DAA5A"));
            } else {
                holder.mOrderStatus.setText("Cancelled");
                holder.mOrderStatusIcon.setImageResource(R.drawable.ic_odercancel);
                holder.mOrderStatus.setTextColor(Color.parseColor("#db041a"));
            }
        }

        if (TextUtils.isEmpty(mOrdersList.get(position).PaymentMode)) {
            holder.mOrderStatus.setVisibility(View.GONE);
            holder.mOrderStatusIcon.setVisibility(View.GONE);
            holder.mCancelOrder.setVisibility(View.GONE);
        }

        if (!Utils.isEmpty(mOrdersList.get(position).OrderDate)) {
            try {
                SimpleDateFormat format1 = new SimpleDateFormat("yyyy-MM-dd");
                SimpleDateFormat format2 = new SimpleDateFormat("dd-MMM-yyyy");
                Date aDate = format1.parse(mOrdersList.get(position).OrderDate);
                holder.mOrderDate.setText("Ordered on: " + format2.format(aDate));
            } catch (ParseException e) {
                e.printStackTrace();
            }
        }
    }

    private double SumOfOrderAmt(OrdersResponse.OrderList aModel) {
        double aAmt = 0.0;
        if (aModel.ProductList.size() == 1) {
            aAmt = Double.parseDouble(aModel.ProductList.get(0).units) * Double.parseDouble(aModel.ProductList.get(0).price);
        } else {
            for (int a = 0; a < aModel.ProductList.size(); a++) {
                if (aAmt == 0.0) {
                    aAmt = (Double.parseDouble(aModel.ProductList.get(a).units) * Double.parseDouble(aModel.ProductList.get(a).price));
                } else {
                    aAmt = aAmt + (Double.parseDouble(aModel.ProductList.get(a).units) * Double.parseDouble(aModel.ProductList.get(a).price));
                }
            }
        }
        if (aModel.ProductList.get(0).ShowGST == 1) {
            if (!Utils.isEmpty(aModel.GSTTotal)) {
                aAmt = aAmt + Double.parseDouble(aModel.GSTTotal);
            }
        }

        return aAmt;
    }


    @Override
    public int getItemCount() {
        return mOrdersList.size();
    }

    public class MyViewHolder extends RecyclerView.ViewHolder implements View.OnClickListener {

        AppCompatTextView mOrderId, mOrderStatus, mAddressTypename, mOrderAmount, mOrderDate, mCancelOrder;
        AppCompatImageView mAddressIcon, mOrderStatusIcon;
        RelativeLayout mParentLayout;

        public MyViewHolder(@NonNull View itemView) {
            super(itemView);
            mCancelOrder = itemView.findViewById(R.id.cancaleorder);
            mOrderId = itemView.findViewById(R.id.orderid);
            mOrderStatus = itemView.findViewById(R.id.orderstatus);
            mAddressIcon = itemView.findViewById(R.id.addresstypeicon);
            mAddressTypename = itemView.findViewById(R.id.addresstypename);
            mOrderAmount = itemView.findViewById(R.id.orderamount);
            mOrderDate = itemView.findViewById(R.id.orderdate);
            mOrderStatusIcon = itemView.findViewById(R.id.orderplacedicon);
            mParentLayout = itemView.findViewById(R.id.parentlayout);
            mParentLayout.setOnClickListener(this);
            mCancelOrder.setOnClickListener(this);
        }

        @Override
        public void onClick(View v) {
            if (v.getId() == R.id.parentlayout)
                monTopsellingClick.onTopsellingClick(getAdapterPosition(), 0, 0);
            else
                monTopsellingClick.onTopsellingClick(getAdapterPosition(), 1, 0);
        }
    }
}
