package com.mintplus.view.Checkout.adapter;

import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;

import androidx.annotation.NonNull;
import androidx.appcompat.widget.AppCompatTextView;
import androidx.recyclerview.widget.RecyclerView;

import com.mintplus.R;
import com.mintplus.data.network.response.CouponList;
import com.mintplus.di.listeners.onCategoryClick;
import com.mintplus.di.utility.Utils;

import java.util.ArrayList;
import java.util.List;

public class CouponAdapter extends RecyclerView.Adapter<CouponAdapter.MyViewHolder> {

    private List<CouponList> mCouponList = new ArrayList<>();
    private onCategoryClick monCategoryClick;

    public CouponAdapter(List<CouponList> aCouponList, onCategoryClick aonCategoryClick) {
        this.mCouponList = aCouponList;
        this.monCategoryClick = aonCategoryClick;
    }

    @NonNull
    @Override
    public CouponAdapter.MyViewHolder onCreateViewHolder(@NonNull ViewGroup parent, int viewType) {
        View itemView = LayoutInflater.from(parent.getContext()).inflate(R.layout.coupon_item, parent, false);
        return new CouponAdapter.MyViewHolder(itemView);
    }

    @Override
    public void onBindViewHolder(@NonNull CouponAdapter.MyViewHolder holder, int position) {
        if (!Utils.isEmpty(mCouponList.get(position).OfferCode)) {
            holder.mCouponCode.setText(mCouponList.get(position).OfferCode);
        }

        if (!Utils.isEmpty(mCouponList.get(position).OfferName)) {
            holder.mOfferTitle.setText(mCouponList.get(position).OfferName);
        }

        if (!Utils.isEmpty(mCouponList.get(position).OfferDesc)) {
            holder.mOfferDesc.setText(mCouponList.get(position).OfferDesc);
        }

        holder.mApplyBtn.setTag(position);
    }

    @Override
    public int getItemCount() {
        return mCouponList.size();
    }

    public class MyViewHolder extends RecyclerView.ViewHolder implements View.OnClickListener {

        AppCompatTextView mCouponCode, mApplyBtn, mOfferTitle, mOfferDesc;

        public MyViewHolder(@NonNull View itemView) {
            super(itemView);
            mCouponCode = itemView.findViewById(R.id.couponcode);
            mOfferTitle = itemView.findViewById(R.id.offertitle);
            mOfferDesc = itemView.findViewById(R.id.offerdesc);
            mApplyBtn = itemView.findViewById(R.id.applybutton);
            mApplyBtn.setOnClickListener(this);
        }

        @Override
        public void onClick(View v) {
            monCategoryClick.onCategoryClick(getAdapterPosition());
        }
    }
}
