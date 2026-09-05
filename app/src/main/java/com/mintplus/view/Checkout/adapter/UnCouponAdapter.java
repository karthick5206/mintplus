package com.mintplus.view.Checkout.adapter;

import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;

import androidx.annotation.NonNull;
import androidx.appcompat.widget.AppCompatTextView;
import androidx.recyclerview.widget.RecyclerView;

import com.mintplus.R;
import com.mintplus.data.network.response.UnCouponList;
import com.mintplus.di.listeners.onCategoryClick;
import com.mintplus.di.utility.Utils;

import java.util.ArrayList;
import java.util.List;

public class UnCouponAdapter extends RecyclerView.Adapter<UnCouponAdapter.MyViewHolder> {

    private List<UnCouponList> mUnCouponList = new ArrayList<>();
    private onCategoryClick monCategoryClick;

    public UnCouponAdapter(List<UnCouponList> aUnCouponList, onCategoryClick aonCategoryClick) {
        this.mUnCouponList = aUnCouponList;
        this.monCategoryClick = aonCategoryClick;
    }

    @NonNull
    @Override
    public UnCouponAdapter.MyViewHolder onCreateViewHolder(@NonNull ViewGroup parent, int viewType) {
        View itemView = LayoutInflater.from(parent.getContext()).inflate(R.layout.coupon_item, parent, false);
        return new UnCouponAdapter.MyViewHolder(itemView);
    }

    @Override
    public void onBindViewHolder(@NonNull UnCouponAdapter.MyViewHolder holder, int position) {
        if (!Utils.isEmpty(mUnCouponList.get(position).OfferCode)) {
            holder.mCouponCode.setText(mUnCouponList.get(position).OfferCode);
        }

        if (!Utils.isEmpty(mUnCouponList.get(position).OfferName)) {
            holder.mOfferTitle.setText(mUnCouponList.get(position).OfferName);
        }

        if (!Utils.isEmpty(mUnCouponList.get(position).OfferDesc)) {
            holder.mOfferDesc.setText(mUnCouponList.get(position).OfferDesc);
        }

        holder.mApplyBtn.setVisibility(View.INVISIBLE);
    }

    @Override
    public int getItemCount() {
        return mUnCouponList.size();
    }

    public class MyViewHolder extends RecyclerView.ViewHolder  {

        AppCompatTextView mCouponCode, mApplyBtn, mOfferTitle, mOfferDesc;

        public MyViewHolder(@NonNull View itemView) {
            super(itemView);
            mCouponCode = itemView.findViewById(R.id.couponcode);
            mOfferTitle = itemView.findViewById(R.id.offertitle);
            mOfferDesc = itemView.findViewById(R.id.offerdesc);
            mApplyBtn = itemView.findViewById(R.id.applybutton);
        }

    }
}
